<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getAuthErrorMessage, usePhoneOtp } from '@/composables/usePhoneOtp'
import AuthShell from '@/components/auth/AuthShell.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const auth = useAuthStore()
const router = useRouter()
const otp = usePhoneOtp()

const email = ref('')
const password = ref('')
const confirmPassword = ref('')

async function handleRequestCode() {
  await otp.requestCode((phone) => auth.requestActivationCode({ phone }))
}

async function handleActivate() {
  otp.errorMessage.value = null
  if (password.value !== confirmPassword.value) {
    otp.errorMessage.value = 'As palavras-passe não coincidem.'
    return
  }
  try {
    await auth.activateAccount({
      phone: otp.phone.value,
      code: otp.code.value,
      email: email.value,
      password: password.value,
    })
    await router.push('/')
  } catch (error) {
    otp.errorMessage.value = getAuthErrorMessage(
      error,
      'Não foi possível ativar a conta. Tente novamente.',
    )
  }
}
</script>

<template>
  <AuthShell
    eyebrow="Ativação de conta"
    title="Ativar conta de cliente"
    description="Introduza o número de telemóvel associado à sua ficha Megactec para receber um código de ativação de 6 dígitos."
  >
    <div
      v-if="otp.errorMessage.value"
      role="alert"
      class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      {{ otp.errorMessage.value }}
    </div>

    <form
      v-if="otp.step.value === 'request'"
      class="space-y-4"
      novalidate
      @submit.prevent="handleRequestCode"
    >
      <div>
        <label for="activate-phone" class="mb-1.5 block text-xs font-medium text-body"
          >Número de telemóvel</label
        >
        <input
          id="activate-phone"
          v-model="otp.phone.value"
          type="tel"
          autocomplete="tel"
          placeholder="912 345 678"
          class="field"
        />
        <p class="mt-1.5 text-xs text-muted">
          Utilize o número fornecido à Megactec aquando do registo da reparação.
        </p>
      </div>

      <button type="submit" class="button-primary w-full" :disabled="auth.pending">
        <AppIcon name="phone" :size="16" />
        {{ auth.pending ? 'A enviar…' : 'Enviar código de 6 dígitos' }}
      </button>
    </form>

    <form v-else class="space-y-4" novalidate @submit.prevent="handleActivate">
      <div class="rounded-xl border border-line bg-surface-muted p-4 text-xs leading-5 text-body">
        <p>{{ otp.infoMessage.value }}</p>
        <p v-if="otp.maskedPhone.value" class="mt-1 font-medium text-ink">
          Destino: {{ otp.maskedPhone.value }}
        </p>
        <p v-if="otp.demoCodeHint.value" class="mt-1 text-brand-ink">
          Código de demonstração (sem SMS real): <strong>{{ otp.demoCodeHint.value }}</strong>
        </p>
      </div>

      <div>
        <div class="mb-1.5 flex items-center justify-between gap-2">
          <label for="activate-code" class="block text-xs font-medium text-body"
            >Código de ativação (6 dígitos)</label
          >
          <button
            type="button"
            class="text-xs font-medium text-brand-ink underline underline-offset-4"
            @click="otp.resetToPhoneStep"
          >
            Alterar número
          </button>
        </div>
        <input
          id="activate-code"
          v-model="otp.code.value"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="6"
          placeholder="000000"
          class="field tracking-[0.25em]"
        />
      </div>

      <div>
        <label for="activate-email" class="mb-1.5 block text-xs font-medium text-body"
          >Email da conta</label
        >
        <input
          id="activate-email"
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="nome@exemplo.pt"
          class="field"
        />
      </div>

      <div>
        <label for="activate-password" class="mb-1.5 block text-xs font-medium text-body"
          >Nova palavra-passe</label
        >
        <input
          id="activate-password"
          v-model="password"
          type="password"
          autocomplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          class="field"
        />
      </div>

      <div>
        <label for="activate-confirm" class="mb-1.5 block text-xs font-medium text-body"
          >Confirmar palavra-passe</label
        >
        <input
          id="activate-confirm"
          v-model="confirmPassword"
          type="password"
          autocomplete="new-password"
          class="field"
        />
      </div>

      <button type="submit" class="button-primary w-full" :disabled="auth.pending">
        <AppIcon name="check" :size="16" />
        {{ auth.pending ? 'A ativar…' : 'Validar código e ativar conta' }}
      </button>

      <button
        type="button"
        class="button-secondary w-full"
        :disabled="auth.pending || otp.resendCooldown.value > 0"
        @click="handleRequestCode"
      >
        {{
          otp.resendCooldown.value > 0
            ? `Reenviar código (${otp.resendCooldown.value}s)`
            : 'Reenviar código de 6 dígitos'
        }}
      </button>
    </form>

    <div class="mt-6 border-t border-line pt-5 text-center text-xs text-muted">
      Já tem conta ativa?
      <RouterLink to="/entrar" class="ml-1 font-medium text-brand-ink underline underline-offset-4"
        >Iniciar sessão</RouterLink
      >
    </div>
  </AuthShell>
</template>
