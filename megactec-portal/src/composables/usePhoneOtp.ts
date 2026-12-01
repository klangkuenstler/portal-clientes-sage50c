import { onScopeDispose, ref } from 'vue'
import { AuthError } from '@/services/auth'
import type { RequestPhoneCodeResult } from '@/types/auth'

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  return error instanceof AuthError ? error.message : fallback
}

export function usePhoneOtp() {
  const step = ref<'request' | 'verify'>('request')
  const phone = ref('')
  const code = ref('')
  const infoMessage = ref<string | null>(null)
  const maskedPhone = ref<string | null>(null)
  const demoCodeHint = ref<string | null>(null)
  const errorMessage = ref<string | null>(null)
  const resendCooldown = ref(0)

  let cooldownTimer: ReturnType<typeof setInterval> | null = null

  function stopCooldown() {
    if (cooldownTimer !== null) {
      clearInterval(cooldownTimer)
      cooldownTimer = null
    }
  }

  function startCooldown(seconds: number) {
    stopCooldown()
    resendCooldown.value = Math.max(0, seconds)
    if (resendCooldown.value === 0) return
    cooldownTimer = setInterval(() => {
      if (resendCooldown.value <= 1) {
        resendCooldown.value = 0
        stopCooldown()
      } else {
        resendCooldown.value -= 1
      }
    }, 1000)
  }

  async function requestCode(
    send: (rawPhone: string) => Promise<RequestPhoneCodeResult>,
  ): Promise<boolean> {
    errorMessage.value = null
    try {
      const result = await send(phone.value)
      infoMessage.value = result.message
      maskedPhone.value = result.maskedPhone
      demoCodeHint.value = result.demoCodeHint ?? null
      step.value = 'verify'
      startCooldown(result.resendAfterSeconds)
      return true
    } catch (error) {
      errorMessage.value = getAuthErrorMessage(
        error,
        'Não foi possível enviar o código. Tente novamente.',
      )
      return false
    }
  }

  function resetToPhoneStep() {
    stopCooldown()
    resendCooldown.value = 0
    code.value = ''
    errorMessage.value = null
    step.value = 'request'
  }

  onScopeDispose(stopCooldown)

  return {
    step,
    phone,
    code,
    infoMessage,
    maskedPhone,
    demoCodeHint,
    errorMessage,
    resendCooldown,
    requestCode,
    resetToPhoneStep,
  }
}
