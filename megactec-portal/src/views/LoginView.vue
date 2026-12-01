<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getAuthErrorMessage } from '@/composables/usePhoneOtp'
import { DEMO_AUTH_EMAIL, DEMO_AUTH_PASSWORD, DEMO_AUTH_PHONE } from '@/services/mock/auth'
import AuthShell from '@/components/auth/AuthShell.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const identifier = ref('')
const password = ref('')
const errorMessage = ref<string | null>(null)

function redirectTarget(): string {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/'
}

async function handleSubmit() {
  errorMessage.value = null
  try {
    await auth.signIn({ identifier: identifier.value, password: password.value })
    await router.push(redirectTarget())
  } catch (error) {
    errorMessage.value = getAuthErrorMessage(error, 'Não foi possível iniciar sessão.')
  }
}

async function handleDemoSignIn() {
  errorMessage.value = null
  try {
    await auth.signInDemo()
    await router.push(redirectTarget())
  } catch (error) {
    errorMessage.value = getAuthErrorMessage(
      error,
      'Não foi possível entrar em modo demonstração.',
    )
  }
}
</script>

<template>
  <AuthShell
    eyebrow="Acesso ao portal"
    title="Iniciar sessão"
    description="Consulte o estado das suas reparações e equipamentos registados na Megactec."
  >
    <form class="space-y-4" novalidate @submit.prevent="handleSubmit">
      <div
        v-if="errorMessage"
        role="alert"
        class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
      >
        {{ errorMessage }}
      </div>

      <div>
        <label for="login-identifier" class="mb-1.5 block text-xs font-medium text-body"
          >Telemóvel ou email</label
        >
        <input
          id="login-identifier"
          v-model="identifier"
          type="text"
          autocomplete="username"
          placeholder="912 345 678 ou nome@exemplo.pt"
          class="field"
        />
      </div>

      <div>
        <div class="mb-1.5 flex items-center justify-between gap-2">
          <label for="login-password" class="block text-xs font-medium text-body"
            >Palavra-passe</label
          >
          <RouterLink
            to="/recuperar-acesso"
            class="text-xs font-medium text-brand-ink underline underline-offset-4"
            >Esqueceu-se da palavra-passe?</RouterLink
          >
        </div>
        <input
          id="login-password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          class="field"
        />
      </div>

      <button type="submit" class="button-primary w-full" :disabled="auth.pending">
        <AppIcon name="lock" :size="16" />
        {{ auth.pending ? 'A entrar…' : 'Iniciar sessão' }}
      </button>
    </form>

    <div class="mt-6 border-t border-line pt-5">
      <p class="text-xs leading-5 text-muted">
        Ainda não tem acesso ao portal? Se já tem ficha na Megactec, ative a sua conta com o seu
        número de telemóvel.
      </p>
      <RouterLink to="/ativar-conta" class="button-secondary mt-3 w-full">
        <AppIcon name="phone" :size="16" />
        Ativar conta com código de 6 dígitos
      </RouterLink>
    </div>

    <div class="mt-5 rounded-xl bg-surface-muted p-4 text-xs leading-5 text-muted">
      <p class="font-medium text-ink">Acesso rápido de demonstração</p>
      <p class="mt-1">
        Telemóvel <code>{{ DEMO_AUTH_PHONE }}</code> ou email <code>{{ DEMO_AUTH_EMAIL }}</code> ·
        palavra-passe <code>{{ DEMO_AUTH_PASSWORD }}</code>
      </p>
      <button
        type="button"
        class="mt-3 text-xs font-semibold text-brand-ink underline underline-offset-4"
        :disabled="auth.pending"
        @click="handleDemoSignIn"
      >
        Entrar em modo demonstração
      </button>
    </div>
  </AuthShell>
</template>
