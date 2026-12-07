<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// id, autocomplete, placeholder and other attributes go to the <input>, as in PhoneInput.
defineOptions({ inheritAttrs: false })

const value = defineModel<string>({ required: true })

const visible = ref(false)
</script>

<template>
  <div class="relative">
    <!-- Edge draws its own reveal button on password fields; hide it so only ours shows. -->
    <input
      v-model="value"
      v-bind="$attrs"
      :type="visible ? 'text' : 'password'"
      class="field pr-11 [&::-ms-reveal]:hidden"
    />
    <button
      type="button"
      class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-xl text-muted transition-colors hover:text-ink focus-visible:-outline-offset-4"
      :aria-pressed="visible"
      :aria-label="visible ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'"
      @click="visible = !visible"
    >
      <AppIcon :name="visible ? 'eye-off' : 'eye'" :size="18" />
    </button>
  </div>
</template>
