import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from '../App.vue'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'
import { useDemoStore } from '@/stores/demo'

let wrapper: VueWrapper

async function settleRequest() {
  await flushPromises()
  await vi.advanceTimersByTimeAsync(400)
  await flushPromises()
}

async function openPage(path: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  // Router guards require an authenticated session for portal routes.
  const signedIn = useAuthStore(pinia).signInDemo()
  await settleRequest()
  await signedIn
  await router.push(path)
  await router.isReady()
  wrapper = mount(App, { global: { plugins: [pinia, router] } })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})

afterEach(() => {
  wrapper?.unmount()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('repair tracking demo', () => {
  it('shows loading, the demo disclosure, and a navigable repair detail', async () => {
    await openPage('/')
    expect(wrapper.text()).toContain('A carregar reparações')
    expect(wrapper.text()).toContain('sem ligação ao Sage')
    await settleRequest()

    await wrapper.get('a[href="/reparacoes/demo-repair-1"]').trigger('click')
    await vi.dynamicImportSettled()
    await settleRequest()

    expect(wrapper.get('h1').text()).toBe('PAT DEMO/42')
    expect(wrapper.text()).toContain('Pedido de Assistência Técnica (PAT)')
    expect(wrapper.text()).toContain('A aguardar material')
    expect(wrapper.text()).toContain('DEMO-MLR-001')
    expect(wrapper.text()).not.toMatch(/garantia/i)
    // The Sage status code behind the label never reaches the page.
    expect(wrapper.html()).not.toContain('AGUARDA MATERIAL')
    expect(wrapper.text()).toContain('Histórico de estados')
    expect(wrapper.text()).toContain(
      'O equipamento não escoa a água no final do programa de lavagem.',
    )
    expect(wrapper.text()).not.toContain('Notas da equipa')
  })

  it('combines accent-insensitive search with process filters and can reset them', async () => {
    await openPage('/reparacoes')
    await settleRequest()
    await wrapper.get('#repair-search').setValue('maquina')
    await wrapper.get('#repair-filter').setValue('closed')
    await flushPromises()

    expect(wrapper.text()).toContain('1 reparação encontrada')
    expect(wrapper.text()).toContain('PAT DEMO/11')
    expect(wrapper.text()).not.toContain('PAT DEMO/42')

    await wrapper.get('#repair-search').setValue('inexistente')
    expect(wrapper.text()).toContain('Nenhuma reparação encontrada')
    const reset = wrapper.findAll('button').find((button) => button.text() === 'Limpar filtros')!
    await reset.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('5 reparações encontradas')
  })

  it('clears displayed records on denied access and recovers when the scenario changes', async () => {
    await openPage('/reparacoes/demo-repair-1')
    await settleRequest()
    expect(wrapper.text()).toContain('DEMO-MLR-001')

    useDemoStore().scenario = 'unauthorised'
    await flushPromises()
    expect(wrapper.text()).not.toContain('DEMO-MLR-001')
    await settleRequest()
    expect(wrapper.text()).toContain('Acesso não autorizado')

    useDemoStore().scenario = 'normal'
    await settleRequest()
    expect(wrapper.text()).toContain('DEMO-MLR-001')
  })

  it('handles empty, error, and unavailable scenarios without showing sample records', async () => {
    await openPage('/reparacoes')
    for (const [scenario, text] of [
      ['empty', 'Ainda não existem reparações'],
      ['error', 'Não foi possível carregar os dados'],
      ['unavailable', 'Serviço temporariamente indisponível'],
    ] as const) {
      useDemoStore().scenario = scenario
      await settleRequest()
      expect(wrapper.text()).toContain(text)
      expect(wrapper.text()).not.toContain('PAT DEMO/42')
    }
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Tentar novamente'))!
    await retry.trigger('click')
    expect(wrapper.text()).toContain('A carregar reparações')
    await settleRequest()
    expect(wrapper.text()).toContain('Serviço temporariamente indisponível')
  })

  it('reloads reused detail routes and handles missing optional data and unknown IDs', async () => {
    await openPage('/reparacoes/demo-repair-2')
    await settleRequest()
    expect(wrapper.text()).toContain('A máquina interrompe o programa antes de terminar.')
    await router.push('/reparacoes/demo-repair-3')
    await settleRequest()
    expect(wrapper.get('h1').text()).toBe('PAT DEMO/38')
    expect(wrapper.text()).toContain('Sem observações.')
    expect(wrapper.text()).not.toContain('DEMO-MLL-002')
    await router.push('/reparacoes/not-a-demo-record')
    await settleRequest()
    expect(wrapper.text()).toContain('Reparação não encontrada')
    expect(wrapper.text()).not.toContain('PAT DEMO/38')
  })

  it('shows a repair without equipment in the dashboard, the list and the detail', async () => {
    await openPage('/')
    await settleRequest()
    const dashboardLink = wrapper.get('a[href="/reparacoes/demo-repair-5"]')
    expect(dashboardLink.text()).toContain('Equipamento não disponível')
    expect(dashboardLink.text()).toContain('PAT DEMO/47')
    // Three distinct equipment records; the repair without equipment adds none.
    const equipmentStat = wrapper.findAll('h2').find((h) => h.text() === 'Equipamentos')!
    expect(equipmentStat.element.closest('.panel')!.textContent).toContain('3')

    await router.push('/reparacoes')
    await vi.dynamicImportSettled()
    await settleRequest()
    await wrapper.get('#repair-search').setValue('demo/47')
    await flushPromises()
    expect(wrapper.text()).toContain('1 reparação encontrada')
    expect(wrapper.get('a[href="/reparacoes/demo-repair-5"]').text()).toContain(
      'Equipamento não disponível',
    )

    await router.push('/reparacoes/demo-repair-5')
    await vi.dynamicImportSettled()
    await settleRequest()
    expect(wrapper.get('h1').text()).toBe('PAT DEMO/47')
    const equipmentPanel = wrapper.get('section[aria-labelledby="equipment-title"]')
    expect(equipmentPanel.text()).toContain('Equipamento não disponível')
    expect(equipmentPanel.text()).not.toContain('Marca')
    expect(wrapper.text()).toContain('Visita técnica agendada')
  })

  it('offers a way back from unknown routes', async () => {
    await openPage('/pagina-inexistente')
    expect(wrapper.get('h1').text()).toBe('Página não encontrada')
    expect(wrapper.get('main a').attributes('href')).toBe('/')
  })
})
