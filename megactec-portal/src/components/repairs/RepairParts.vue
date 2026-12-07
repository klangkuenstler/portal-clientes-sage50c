<script setup lang="ts">
import type { RepairPart } from '@/types/repair'
import { formatQuantity } from '@/utils/format'

// Parts applied on the PAT (API_CONTRACT.md §4.6): the article name and the quantity only.
// No value of any kind is shown, and the type has none to show.
defineProps<{ parts: RepairPart[] }>()
</script>

<template>
  <section class="panel p-6" aria-labelledby="parts-title">
    <h2 id="parts-title" class="text-lg font-semibold text-ink">Peças aplicadas</h2>
    <p v-if="!parts.length" class="mt-2 text-sm text-muted">
      Não há peças aplicadas nesta reparação.
    </p>
    <table v-else class="mt-5 w-full text-sm" aria-labelledby="parts-title">
      <thead>
        <tr class="border-b border-line text-left text-xs text-muted">
          <th scope="col" class="pb-2 font-normal">Peça</th>
          <th scope="col" class="pb-2 text-right font-normal">Quantidade</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(part, index) in parts"
          :key="index"
          class="border-b border-line last:border-b-0"
        >
          <th scope="row" class="py-3 pr-4 text-left font-medium break-words text-ink">
            {{ part.description }}
          </th>
          <td class="py-3 text-right text-body tabular-nums">
            {{ formatQuantity(part.quantity) }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
