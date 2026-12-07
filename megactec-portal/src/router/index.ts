import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { getActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, from, savedPosition) =>
    savedPosition ?? (to.path === from.path ? false : { top: 0 }),
  routes: [
    {
      path: '/entrar',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { title: 'Iniciar sessão', layout: 'auth', guestOnly: true },
    },
    {
      path: '/ativar-conta',
      name: 'activate-account',
      component: () => import('@/views/ActivateAccountView.vue'),
      meta: { title: 'Ativar conta', layout: 'auth', guestOnly: true },
    },
    {
      path: '/recuperar-acesso',
      name: 'recover-access',
      component: () => import('@/views/RecoverAccessView.vue'),
      meta: { title: 'Recuperar acesso', layout: 'auth', guestOnly: true },
    },
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { title: 'Visão geral', requiresAuth: true },
    },
    {
      path: '/reparacoes',
      name: 'repairs',
      component: () => import('@/views/RepairsView.vue'),
      meta: { title: 'Reparações', requiresAuth: true },
    },
    {
      path: '/reparacoes/:id',
      name: 'repair-detail',
      component: () => import('@/views/RepairDetailView.vue'),
      meta: { title: 'Detalhe da reparação', requiresAuth: true },
    },
    {
      path: '/notificacoes',
      name: 'notifications',
      component: () => import('@/views/NotificationsView.vue'),
      meta: { title: 'Notificações', requiresAuth: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: 'Página não encontrada' },
    },
  ],
})

router.beforeEach(async (to) => {
  const pinia = getActivePinia()
  if (!pinia) return true
  const auth = useAuthStore(pinia)
  await auth.initialize()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }
  return true
})

router.afterEach((to, from) => {
  document.title = `${String(to.meta.title)} · Megactec`
  if (to.path !== from.path) {
    void nextTick(() => document.getElementById('main-content')?.focus({ preventScroll: true }))
  }
})

export default router
