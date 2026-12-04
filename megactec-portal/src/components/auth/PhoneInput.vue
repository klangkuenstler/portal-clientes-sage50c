<script setup lang="ts">
import { computed } from 'vue'
import { PHONE_COUNTRIES, flagEmoji, shouldShowCountryPicker } from '@/utils/phone'

defineOptions({ inheritAttrs: false })

const value = defineModel<string>({ required: true })
const dialCode = defineModel<string>('dialCode', { required: true })

const showPicker = computed(() => shouldShowCountryPicker(value.value))
const selected = computed(
  () =>
    PHONE_COUNTRIES.find((country) => country.dialCode === dialCode.value) ?? PHONE_COUNTRIES[0]!,
)
</script>

<template>
  <div class="flex gap-2">
    <div
      v-if="showPicker"
      class="relative flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm text-ink focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-brand-ink"
    >
      <span aria-hidden="true">{{ flagEmoji(selected.iso) }}</span>
      <span aria-hidden="true">{{ selected.dialCode }}</span>
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
        class="text-muted"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
      <select
        v-model="dialCode"
        aria-label="Indicativo do país"
        class="absolute inset-0 cursor-pointer opacity-0"
      >
        <option v-for="country in PHONE_COUNTRIES" :key="country.iso" :value="country.dialCode">
          {{ flagEmoji(country.iso) }} {{ country.name }} ({{ country.dialCode }})
        </option>
      </select>
    </div>
    <input v-model="value" v-bind="$attrs" class="field min-w-0 flex-1" />
  </div>
</template>
