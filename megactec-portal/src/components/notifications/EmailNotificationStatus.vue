<script setup lang="ts">
import { computed, ref } from 'vue'
import { AuthError } from '@/services/auth'
import { useAuthStore } from '@/stores/auth'
import type { StatusTone } from '@/types/repair'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusBadge from '@/components/repairs/StatusBadge.vue'

const auth = useAuthStore()
const sending = ref(false)
const feedback = ref<{ kind: 'done' | 'failed'; text: string } | null>(null)

// Email is sent only to a verified address (API_CONTRACT.md §6).
const state = computed<'none' | 'pending' | 'active'>(() => {
  const user = auth.user
  if (!user?.email) return 'none'
  return user.emailVerified ? 'active' : 'pending'
})
// The badge is the shared status badge: text and colour together.
const badge = computed<{ label: string; tone: StatusTone }>(() => {
  switch (state.value) {
    case 'active':
      return { label: 'Ativas · email verificado', tone: 'success' }
    case 'pending':
      return { label: 'Email por verificar', tone: 'warning' }
    default:
      return { label: 'Desativadas', tone: 'neutral' }
  }
})

async function resend() {
  sending.value = true
  feedback.value = null
  try {
    await auth.resendEmailVerification()
    feedback.value = {
      kind: 'done',
      text: auth.user?.isDemo
        ? 'Demonstração: o pedido foi apenas simulado. Não foi enviado nenhum email.'
        : 'Pedido registado. Se a ligação não chegar dentro de alguns minutos, verifique a pasta de correio não solicitado.',
    }
  } catch (error) {
    feedback.value = {
      kind: 'failed',
      text:
        error instanceof AuthError && error.code !== 'error'
          ? error.message
          : 'Não foi possível pedir uma nova ligação. Tente novamente dentro de momentos.',
    }
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section class="panel p-5 sm:p-6" aria-labelledby="email-status-title">
    <div class="flex flex-wrap items-start gap-4">
      <span class="rounded-xl bg-surface-muted p-3 text-muted"
        ><AppIcon name="mail" :size="21"
      /></span>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id="email-status-title" class="text-base font-semibold text-ink">
            Notificações por email
          </h2>
          <StatusBadge :status="badge" />
        </div>

        <p v-if="state === 'active'" class="mt-2 text-sm leading-6 text-body">
          Quando o estado de uma reparação mudar, é enviado um aviso para
          <strong class="break-all font-medium text-ink">{{ auth.user?.email }}</strong
          >.
        </p>
        <p v-else-if="state === 'pending'" class="mt-2 text-sm leading-6 text-body">
          Indicou o email
          <strong class="break-all font-medium text-ink">{{ auth.user?.email }}</strong
          >, mas ainda não o confirmou. Só recebe avisos por email depois de abrir a ligação de
          confirmação enviada para esse endereço.
        </p>
        <p v-else class="mt-2 text-sm leading-6 text-body">
          Não indicou um email ao ativar a conta, por isso não recebe avisos por email. As
          alterações de estado continuam disponíveis nesta página.
        </p>

        <p
          v-if="auth.user?.isDemo"
          class="mt-3 flex items-start gap-2 text-xs leading-5 text-amber-950"
        >
          <AppIcon name="info" :size="15" class="mt-0.5" />
          <span
            ><strong>Demonstração</strong> — não é enviado nenhum email real, nem para confirmar o
            endereço nem para avisar de alterações de estado.</span
          >
        </p>

        <div v-if="state === 'pending'" class="mt-4">
          <button type="button" class="button-secondary" :disabled="sending" @click="resend">
            <AppIcon name="refresh" :size="16" />Reenviar ligação de confirmação
          </button>
        </div>
        <p
          v-if="feedback"
          class="mt-3 text-sm leading-6"
          :class="feedback.kind === 'failed' ? 'text-red-800' : 'text-body'"
          :role="feedback.kind === 'failed' ? 'alert' : 'status'"
        >
          {{ feedback.text }}
        </p>
      </div>
    </div>
  </section>
</template>
