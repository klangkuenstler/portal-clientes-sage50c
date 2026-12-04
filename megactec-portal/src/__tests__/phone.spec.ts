import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PhoneInput from '@/components/auth/PhoneInput.vue'
import { composePhone, flagEmoji, shouldShowCountryPicker } from '@/utils/phone'

describe('phone utils', () => {
  it('shows the country picker only for values that start with a digit', () => {
    expect(shouldShowCountryPicker('')).toBe(false)
    expect(shouldShowCountryPicker('9')).toBe(true)
    expect(shouldShowCountryPicker(' 912 345 678')).toBe(true)
    expect(shouldShowCountryPicker('+351912345678')).toBe(false)
    expect(shouldShowCountryPicker('nome@exemplo.pt')).toBe(false)
  })

  it('prefixes the dialling code only while the picker is shown', () => {
    expect(composePhone('912 345 678', '+351')).toBe('+351 912 345 678')
    expect(composePhone('+34 612 345 678', '+351')).toBe('+34 612 345 678')
    expect(composePhone('', '+351')).toBe('')
  })

  it('builds flag emoji from ISO codes', () => {
    expect(flagEmoji('PT')).toBe('🇵🇹')
  })
})

describe('PhoneInput', () => {
  it('hides the picker by default and shows it once the value starts with a digit', async () => {
    const wrapper = mount(PhoneInput, {
      props: {
        modelValue: '',
        dialCode: '+351',
        'onUpdate:modelValue': (v: string) => wrapper.setProps({ modelValue: v }),
      },
    })
    expect(wrapper.find('select').exists()).toBe(false)

    await wrapper.get('input').setValue('91')
    expect(wrapper.find('select').exists()).toBe(true)
    expect(wrapper.text()).toContain('🇵🇹')
    expect(wrapper.text()).toContain('+351')
  })
})
