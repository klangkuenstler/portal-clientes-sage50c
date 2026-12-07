import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getAuthService } from '@/services'
import type {
  ActivateAccountPayload,
  AuthUser,
  LoginPayload,
  RecoverAccessPayload,
  RequestPhoneCodePayload,
} from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const initialized = ref(false)
  const pending = ref(false)

  const isAuthenticated = computed(() => user.value !== null)

  async function initialize() {
    if (initialized.value) return
    user.value = await getAuthService().getSession()
    initialized.value = true
  }

  async function run<T>(action: () => Promise<T>): Promise<T> {
    pending.value = true
    try {
      return await action()
    } finally {
      pending.value = false
    }
  }

  async function signIn(payload: LoginPayload) {
    user.value = await run(() => getAuthService().signIn(payload))
    initialized.value = true
  }

  async function signInDemo() {
    user.value = await run(() => getAuthService().signInDemo())
    initialized.value = true
  }

  function requestActivationCode(payload: RequestPhoneCodePayload) {
    return run(() => getAuthService().requestActivationCode(payload))
  }

  async function activateAccount(payload: ActivateAccountPayload) {
    user.value = await run(() => getAuthService().activateAccount(payload))
    initialized.value = true
  }

  function requestRecoveryCode(payload: RequestPhoneCodePayload) {
    return run(() => getAuthService().requestRecoveryCode(payload))
  }

  function confirmRecovery(payload: RecoverAccessPayload) {
    return run(() => getAuthService().confirmRecovery(payload))
  }

  async function signOut() {
    await run(() => getAuthService().signOut())
    user.value = null
  }

  // Not through `run`: a slow request here must not disable sign-out.
  function resendEmailVerification() {
    return getAuthService().resendEmailVerification()
  }

  return {
    user,
    initialized,
    pending,
    isAuthenticated,
    initialize,
    signIn,
    signInDemo,
    requestActivationCode,
    activateAccount,
    requestRecoveryCode,
    confirmRecovery,
    signOut,
    resendEmailVerification,
  }
})
