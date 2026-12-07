import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from '../App.vue'
import router from '@/router'
import RepairParts from '@/components/repairs/RepairParts.vue'
import { demoRepairs } from '@/services/mock/fixtures'
import { useAuthStore } from '@/stores/auth'
import { formatQuantity } from '@/utils/format'

let wrapper: VueWrapper

async function settleRequest() {
  await flushPromises()
  await vi.advanceTimersByTimeAsync(400)
  await flushPromises()
}

async function openRepair(id: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const signedIn = useAuthStore(pinia).signInDemo()
  await settleRequest()
  await signedIn
  await router.push(`/reparacoes/${id}`)
  await router.isReady()
  wrapper = mount(App, { global: { plugins: [pinia, router] } })
  await vi.dynamicImportSettled()
  await settleRequest()
}

const partsPanel = () => wrapper.get('section[aria-labelledby="parts-title"]')

// A currency or a word that names a money value. Amounts are covered by the exact rows below.
const MONEY =
  /€|\bEUR\b|\beuros?\b|pre[çc]o|custo|desconto|\btota(l|is)\b|\bvalor(es)?\b|\bIVA\b|subtotal|montante|\bpagar\b/i

const cells = (panel: Pick<VueWrapper, 'findAll'>) => ({
  head: panel.findAll('thead th').map((cell) => cell.text()),
  rows: panel.findAll('tbody tr').map((row) => row.findAll('th, td').map((cell) => cell.text())),
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})

afterEach(() => {
  wrapper?.unmount()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('parts applied on the repair detail', () => {
  it('lists the name and the quantity of each part', async () => {
    await openRepair('demo-repair-4')

    expect(partsPanel().get('h2').text()).toBe('Peças aplicadas')
    expect(
      partsPanel()
        .findAll('thead th')
        .map((cell) => cell.text()),
    ).toEqual(['Peça', 'Quantidade'])
    const rows = partsPanel()
      .findAll('tbody tr')
      .map((row) => row.findAll('th, td').map((cell) => cell.text()))
    expect(rows).toEqual([
      ['Rolamento do tambor', '2'],
      ['Retentor do tambor', '1'],
      ['Correia de transmissão', '1'],
    ])
  })

  it('keeps the section and says so when the repair has no parts', async () => {
    await openRepair('demo-repair-1')

    expect(partsPanel().get('h2').text()).toBe('Peças aplicadas')
    expect(partsPanel().text()).toContain('Não há peças aplicadas nesta reparação.')
    expect(partsPanel().find('table').exists()).toBe(false)
  })

  it('shows no money value on the page of any demo repair', async () => {
    for (const repair of demoRepairs) {
      await openRepair(repair.id)
      expect(wrapper.get('h1').text()).toBe(repair.displayNumber)
      // Nothing but the name and the quantity: an extra column or cell fails here.
      expect(cells(partsPanel())).toEqual({
        head: repair.parts.length ? ['Peça', 'Quantidade'] : [],
        rows: repair.parts.map((part) => [part.description, formatQuantity(part.quantity)]),
      })
      expect(wrapper.get('main').text()).not.toMatch(MONEY)
      wrapper.unmount()
    }
  })

  it('ignores any field a response carries beyond the name and the quantity', () => {
    // TypeScript does not strip extra JSON fields at runtime, so the component must not show them.
    const part = { description: 'Peça de teste', quantity: 3, price: 38.5, itemId: 'REF-9911' }
    const panel = mount(RepairParts, { props: { parts: [part] } })

    expect(cells(panel)).toEqual({ head: ['Peça', 'Quantidade'], rows: [['Peça de teste', '3']] })
    expect(panel.text()).not.toContain('38')
    expect(panel.text()).not.toContain('REF-9911')
    panel.unmount()
  })
})
