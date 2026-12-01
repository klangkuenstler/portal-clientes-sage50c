<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps<{
  eyebrow: string
  title: string
  description: string
}>()

const logoUrl = `${import.meta.env.BASE_URL}logo.png`
</script>

<template>
  <div class="min-h-screen bg-canvas px-4 py-8 text-body sm:px-6 sm:py-12">
    <a
      href="#main-content"
      class="sr-only z-50 rounded-lg bg-ink px-5 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >Saltar para o conteúdo</a
    >
    <div class="mx-auto max-w-md">
      <div class="mb-6 flex items-center justify-between gap-4">
        <RouterLink to="/entrar" aria-label="Megactec — Portal do cliente">
          <img :src="logoUrl" alt="Megactec" class="h-auto w-36" />
        </RouterLink>
        <span class="eyebrow">Portal do cliente</span>
      </div>

      <div
        class="mb-5 flex items-start gap-2.5 rounded-xl border border-orange-200/80 bg-orange-50/80 px-4 py-3 text-xs leading-5 text-amber-950"
      >
        <AppIcon name="info" :size="16" class="mt-0.5 text-brand-ink" />
        <p>
          <strong>Modo demonstração</strong> — Autenticação e envio de códigos de 6 dígitos
          simulados localmente, sem envio real de SMS nem ligação ao Sage 50c.
        </p>
      </div>

      <main id="main-content" tabindex="-1" class="panel border-t-[3px] border-t-primary p-6 sm:p-7">
        <p class="eyebrow mb-2 text-brand-ink">{{ eyebrow }}</p>
        <h1 class="text-2xl font-semibold tracking-tight text-ink">{{ title }}</h1>
        <p class="mt-2 text-sm leading-6 text-muted">{{ description }}</p>

        <div class="mt-6">
          <slot />
        </div>
      </main>

      <footer class="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span>Megactec · Portal do Cliente</span>
        <a
          href="https://megactec.pt/contact"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 hover:text-brand-ink"
        >
          Precisa de ajuda? <AppIcon name="external" :size="12" /><span class="sr-only">
            (abre num novo separador)</span
          >
        </a>
      </footer>
    </div>
  </div>
</template>
