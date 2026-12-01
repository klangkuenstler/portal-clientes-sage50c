<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getAuthErrorMessage, usePhoneOtp } from '@/composables/usePhoneOtp'
import AuthShell from '@/components/auth/AuthShell.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const auth = useAuthStore()
const otp = usePhoneOtp()

const newPassword = ref('')
const confirmPassword = ref('')
const completed = ref(false)

async function handleRequestCode() {
  await otp.requestCode((phone) => auth.requestRecoveryCode({ phone }))
}

async function handleConfirmRecovery() {
  otp.errorMessage.value = null
  if (newPassword.value !== confirmPassword.value) {
    otp.errorMessage.value = 'As palavras-passe não coincidem.'
    return
  }
  try {
    await auth.confirmRecovery({
      phone: otp.phone.value,
      code: otp.code.value,
      newPassword: newPassword.value,
    })
    completed.value = true
  } catch (error) {
    otp.errorMessage.value = getAuthErrorMessage(
      error,
      'Não foi possível atualizar a palavra-passe.',
    )
  }
}
</script>

<template>
  <AuthShell
    eyebrow="Recuperação"
    title="Recuperar acesso"
    description="Peça um código de 6 dígitos para o seu telemóvel e defina uma nova palavra-passe."
  >
    <div v-if="completed" class="space-y-4">
      <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        Palavra-passe atualizada no modo de demonstração. Já pode iniciar sessão com os novos dados.
      </div>
      <RouterLink to="/entrar" class="button-primary w-full">Ir para iniciar sessão</RouterLink>
    </div>

    <template v-else>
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
          <label for="recover-phone" class="mb-1.5 block text-xs font-medium text-body"
            >Número de telemóvel</label
          >
          <input
            id="recover-phone"
            v-model="otp.phone.value"
            type="tel"
            autocomplete="tel"
            placeholder="912 345 678"
            class="field"
          />
        </div>

        <button type="submit" class="button-primary w-full" :disabled="auth.pending">
          <AppIcon name="phone" :size="16" />
          {{ auth.pending ? 'A enviar…' : 'Enviar código de 6 dígitos' }}
        </button>
      </form>

      <form v-else class="space-y-4" novalidate @submit.prevent="handleConfirmRecovery">
        <div class="rounded-xl border border-line bg-surface-muted p-4 text-xs leading-5 text-body">
          <p>{{ otp.infoMessage.value }}</p>
          <p v-if="otp.demoCodeHint.value" class="mt-1 text-brand-ink">
            Código de demonstração (sem SMS real): <strong>{{ otp.demoCodeHint.value }}</strong>
          </p>
        </div>

        <div>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="recover-code" class="block text-xs font-medium text-body"
              >Código de 6 dígitos</label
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
            id="recover-code"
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
          <label for="recover-password" class="mb-1.5 block text-xs font-medium text-body"
            >Nova palavra-passe</label
          >
          <input
            id="recover-password"
            v-model="newPassword"
            type="password"
            autocomplete="new-password"
            placeholder="Mínimo de 8 caracteres"
            class="field"
          />
        </div>

        <div>
          <label for="recover-confirm" class="mb-1.5 block text-xs font-medium text-body"
            >Confirmar palavra-passe</label
          >
          <input
            id="recover-confirm"
            v-model="confirmPassword"
            type="password"
            autocomplete="new-password"
            class="field"
          />
        </div>

        <button type="submit" class="button-primary w-full" :disabled="auth.pending">
          <AppIcon name="lock" :size="16" />
          {{ auth.pending ? 'A guardar…' : 'Atualizar palavra-passe' }}
        </button>
      </form>
    </template>

    <div class="mt-6 border-t border-line pt-5 text-center text-xs text-muted">
      <RouterLink to="/entrar" class="font-medium text-brand-ink underline underline-offset-4"
        >Voltar a iniciar sessão</RouterLink
      >
    </div>
  </AuthShell>
</template>
