import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import App from '../App.vue'
import router from '@/router'
import { ServiceError } from '@/services/repairs'
import { DEMO_OTP_CODE } from '@/services/mock/auth'
import { resetDemoNotificationState } from '@/services/mock/notifications'
import { useAuthStore } from '@/stores/auth'
import { useDemoStore } from '@/stores/demo'
import { useNotificationsStore } from '@/stores/notifications'

let wrapper: VueWrapper

async function settleRequest() {
  await flushPromises()
  await vi.advanceTimersByTimeAsync(400)
  await flushPromises()
}

async function signedIn(signIn: (pinia: Pinia) => Promise<void>) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const pending = signIn(pinia)
  await settleRequest()
  await pending
  return pinia
}

async function openPage(path: string, pinia?: Pinia) {
  pinia ??= await signedIn((active) => useAuthStore(active).signInDemo())
  await router.push(path)
  await router.isReady()
  wrapper = mount(App, { global: { plugins: [pinia, router] } })
  await vi.dynamicImportSettled()
}

const menuEntry = () => wrapper.get('nav[aria-label="Navegação principal"] a[href="/notificacoes"]')
const listItems = () => wrapper.findAll('section[aria-labelledby="notification-list-title"] li')
const button = (text: string) => wrapper.findAll('button').find((item) => item.text() === text)

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  window.sessionStorage.clear()
  resetDemoNotificationState()
})

afterEach(() => {
  wrapper?.unmount()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('notification list', () => {
  it('lists status changes from the newest to the oldest, each linked to its repair', async () => {
    await openPage('/notificacoes')
    expect(wrapper.text()).toContain('A carregar notificações')
    await settleRequest()

    const items = listItems()
    expect(items).toHaveLength(6)
    expect(items.map((item) => item.get('a').attributes('href'))).toEqual([
      '/reparacoes/demo-repair-1',
      '/reparacoes/demo-repair-2',
      '/reparacoes/demo-repair-3',
      '/reparacoes/demo-repair-5',
      '/reparacoes/demo-repair-1',
      '/reparacoes/demo-repair-3',
    ])
    expect(items[0]!.text()).toContain('A reparação PAT DEMO/42 mudou de estado')
    expect(items[0]!.text()).toMatch(/Novo estado:\s+A aguardar material/)
    expect(items[0]!.text()).toContain('Por ler')
    expect(items[4]!.text()).toContain('A reparação PAT DEMO/42 mudou de estado')
    expect(items[4]!.text()).toMatch(/Novo estado:\s+Em reparação/)
    expect(items[4]!.text()).not.toContain('Por ler')
    expect(items[4]!.find('button').exists()).toBe(false)
    expect(wrapper.text()).toContain('3 notificações por ler')
    // The Sage status code behind a label never reaches the page.
    expect(wrapper.html()).not.toContain('AGUARDA MATERIAL')
  })

  it('opens the repair of a notification and marks it as read', async () => {
    await openPage('/notificacoes')
    await settleRequest()

    await listItems()[1]!.get('a').trigger('click')
    await vi.dynamicImportSettled()
    await settleRequest()
    await settleRequest()

    expect(wrapper.get('h1').text()).toBe('PAT DEMO/45')
    expect(menuEntry().text()).toContain('2 notificações por ler')
  })
})

describe('unread counter and marking as read', () => {
  it('shows the unread count in the portal menu on any page', async () => {
    await openPage('/reparacoes')
    await settleRequest()

    expect(menuEntry().text()).toContain('Notificações')
    expect(menuEntry().text()).toContain('3 notificações por ler')
    expect(wrapper.get('nav[aria-label="Navegação móvel"]').text()).toContain(
      '3 notificações por ler',
    )
  })

  it('marks one notification as read', async () => {
    await openPage('/notificacoes')
    await settleRequest()

    await listItems()[0]!.get('button').trigger('click')
    await settleRequest()
    await settleRequest()

    expect(listItems()[0]!.text()).not.toContain('Por ler')
    expect(listItems()[0]!.find('button').exists()).toBe(false)
    expect(listItems()[1]!.text()).toContain('Por ler')
    expect(wrapper.text()).toContain('2 notificações por ler')
    expect(menuEntry().text()).toContain('2 notificações por ler')
  })

  it('marks all the notifications shown as read and removes the counter from the menu', async () => {
    await openPage('/notificacoes')
    await settleRequest()

    await button('Marcar todas como lidas')!.trigger('click')
    await settleRequest()
    await settleRequest()

    expect(wrapper.text()).toContain('Não tem notificações por ler')
    expect(wrapper.text()).not.toContain('Por ler')
    expect(button('Marcar todas como lidas')).toBeUndefined()
    expect(menuEntry().text()).toBe('Notificações')

    // The read state is kept by the service, not only by the page.
    await button('Atualizar')!.trigger('click')
    await settleRequest()
    expect(listItems()).toHaveLength(6)
    expect(wrapper.text()).toContain('Não tem notificações por ler')
  })

  it('keeps both notifications read when two requests overlap', async () => {
    await openPage('/notificacoes')
    await settleRequest()

    // A modified click opens the repair in another tab: this page stays and marks it as read.
    // jsdom cannot open one, so the default action is cancelled.
    for (const item of listItems().slice(0, 2)) {
      item.get('a').element.addEventListener('click', (event) => event.preventDefault())
      await item.get('a').trigger('click', { ctrlKey: true })
    }
    expect(button('Atualizar')!.attributes('disabled')).toBeDefined()
    await settleRequest()
    await settleRequest()

    expect(router.currentRoute.value.path).toBe('/notificacoes')
    expect(listItems()[0]!.text()).not.toContain('Por ler')
    expect(listItems()[1]!.text()).not.toContain('Por ler')
    expect(listItems()[2]!.text()).toContain('Por ler')
    expect(wrapper.text()).toContain('1 notificação por ler')
    expect(menuEntry().text()).toContain('1 notificação por ler')
    expect(button('Atualizar')!.attributes('disabled')).toBeUndefined()
  })

  it('reports a failure to mark as read and leaves the notification unread', async () => {
    await openPage('/notificacoes')
    await settleRequest()
    vi.spyOn(useNotificationsStore(), 'markRead').mockRejectedValueOnce(
      new ServiceError('unavailable'),
    )

    await listItems()[0]!.get('button').trigger('click')
    await settleRequest()

    expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível marcar como lida')
    expect(listItems()[0]!.text()).toContain('Por ler')
    expect(menuEntry().text()).toContain('3 notificações por ler')
  })
})

describe('screen states', () => {
  it('shows the empty, error and unavailable states without sample notifications', async () => {
    await openPage('/notificacoes')
    await settleRequest()

    for (const [scenario, text] of [
      ['empty', 'Ainda não tem notificações'],
      ['error', 'Não foi possível carregar os dados'],
      ['unavailable', 'Não é possível consultar as notificações neste momento'],
      ['unauthorised', 'Acesso não autorizado'],
    ] as const) {
      useDemoStore().scenario = scenario
      await settleRequest()
      expect(wrapper.text()).toContain(text)
      expect(wrapper.text()).not.toContain('PAT DEMO/42')
      expect(menuEntry().text()).toBe('Notificações')
    }

    useDemoStore().scenario = 'unavailable'
    await settleRequest()
    await button('Tentar novamente')!.trigger('click')
    expect(wrapper.text()).toContain('A carregar notificações')
    await settleRequest()
    expect(wrapper.text()).toContain('Serviço temporariamente indisponível')

    useDemoStore().scenario = 'normal'
    await settleRequest()
    expect(listItems()).toHaveLength(6)
    expect(menuEntry().text()).toContain('3 notificações por ler')
  })
})

describe('email notification status', () => {
  const emailPanel = () => wrapper.get('section[aria-labelledby="email-status-title"]')
  const activate = (phone: string, notificationEmail: string | null) =>
    signedIn((pinia) =>
      useAuthStore(pinia).activateAccount({
        phone,
        code: DEMO_OTP_CODE,
        password: 'palavra-passe-demo',
        notificationEmail,
      }),
    )

  it('shows a verified email as active, and that the demo sends no email', async () => {
    await openPage('/notificacoes')

    expect(emailPanel().text()).toContain('Ativas · email verificado')
    expect(emailPanel().text()).toContain('demo@exemplo.pt')
    expect(emailPanel().text()).toContain('não é enviado nenhum email real')
    expect(emailPanel().find('button').exists()).toBe(false)
    // The email status does not depend on the notifications request.
    useDemoStore().scenario = 'error'
    await settleRequest()
    expect(emailPanel().text()).toContain('Ativas · email verificado')
  })

  it('shows an unverified email and simulates the resend without sending anything', async () => {
    await openPage('/notificacoes', await activate('915000111', 'novo@exemplo.pt'))

    expect(emailPanel().text()).toContain('Email por verificar')
    expect(emailPanel().text()).toContain('novo@exemplo.pt')
    await emailPanel().get('button').trigger('click')
    expect(emailPanel().get('button').attributes('disabled')).toBeDefined()
    await settleRequest()

    expect(emailPanel().get('[role="status"]').text()).toBe(
      'Demonstração: o pedido foi apenas simulado. Não foi enviado nenhum email.',
    )
    expect(emailPanel().text()).toContain('Email por verificar')
  })

  it('shows email notifications as off when the customer gave no email', async () => {
    await openPage('/notificacoes', await activate('915000222', null))

    expect(emailPanel().text()).toContain('Desativadas')
    expect(emailPanel().text()).toContain('Não indicou um email ao ativar a conta')
    expect(emailPanel().find('button').exists()).toBe(false)
  })
})
