import { defineComponent, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PasswordInput from '@/components/auth/PasswordInput.vue'

function mountField() {
  return mount(PasswordInput, {
    props: { modelValue: '' },
    attrs: { id: 'field', autocomplete: 'new-password', placeholder: 'Mínimo de 8 caracteres' },
  })
}

describe('password field visibility toggle', () => {
  it('starts hidden and switches the input type and aria-pressed on click', async () => {
    const wrapper = mountField()
    const input = wrapper.get('input')
    const toggle = wrapper.get('button')

    expect(input.attributes('type')).toBe('password')
    expect(toggle.attributes('aria-pressed')).toBe('false')
    expect(toggle.attributes('aria-label')).toBe('Mostrar palavra-passe')

    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(toggle.attributes('aria-pressed')).toBe('true')
    expect(toggle.attributes('aria-label')).toBe('Ocultar palavra-passe')

    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('password')
    expect(toggle.attributes('aria-pressed')).toBe('false')
    expect(toggle.attributes('aria-label')).toBe('Mostrar palavra-passe')
  })

  it('uses a non-submitting button and forwards field attributes to the input', () => {
    const wrapper = mountField()
    const input = wrapper.get('input')

    expect(wrapper.get('button').attributes('type')).toBe('button')
    expect(input.attributes('id')).toBe('field')
    expect(input.attributes('autocomplete')).toBe('new-password')
    expect(input.attributes('placeholder')).toBe('Mínimo de 8 caracteres')
    // The wrapper must not receive the id, or the <label for> would point at a <div>.
    expect(wrapper.element.hasAttribute('id')).toBe(false)
  })

  it('keeps the typed value and the v-model in sync while toggling', async () => {
    const wrapper = mountField()
    const input = wrapper.get('input')

    await input.setValue('segredo-123')
    expect(wrapper.emitted('update:modelValue')).toEqual([['segredo-123']])

    await wrapper.get('button').trigger('click')
    expect(input.element.value).toBe('segredo-123')
  })

  it('toggles each field independently', async () => {
    const Host = defineComponent({
      components: { PasswordInput },
      setup: () => ({ first: ref(''), second: ref('') }),
      template: `
        <PasswordInput id="first" v-model="first" />
        <PasswordInput id="second" v-model="second" />
      `,
    })
    const wrapper = mount(Host)
    const [firstToggle, secondToggle] = wrapper.findAll('button')

    await firstToggle!.trigger('click')

    expect(wrapper.get('#first').attributes('type')).toBe('text')
    expect(firstToggle!.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('#second').attributes('type')).toBe('password')
    expect(secondToggle!.attributes('aria-pressed')).toBe('false')
  })
})
