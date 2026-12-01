<script setup lang="ts">
import { useRoute } from 'vue-router'
import PortalLayout from '@/components/layout/PortalLayout.vue'

const route = useRoute()
</script>

<template>
  <RouterView v-if="route.meta.layout === 'auth'" />
  <PortalLayout v-else><RouterView /></PortalLayout>
</template>
