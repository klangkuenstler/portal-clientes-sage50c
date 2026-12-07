import { describe, expect, it } from 'vitest'
import { formatDocumentType, mapSageStatus } from '@/utils/status'

describe('Sage status and document mapping', () => {
  it('maps verified Sage 50c PAT status codes to portal keys, with normalized casing and whitespace', () => {
    expect(mapSageStatus(' 04 aguarda material ')).toEqual({
      key: 'awaiting_parts',
      label: 'A aguardar material',
      tone: 'warning',
    })
    expect(mapSageStatus('22 CLIENTE INCONTAC')).toEqual({
      key: 'awaiting_customer',
      label: 'A aguardar contacto',
      tone: 'warning',
    })
    expect(mapSageStatus('19 PRONTO')).toEqual({ key: 'ready', label: 'Pronto', tone: 'success' })
    expect(mapSageStatus('20 ENTREGUE/CONCLUID')).toEqual({
      key: 'completed',
      label: 'Concluído',
      tone: 'success',
    })
  })

  it('collapses internal sub-states into one portal key', () => {
    expect(mapSageStatus('08 OFICINA').key).toBe('in_workshop')
    expect(mapSageStatus('09 OFICINA VISEU')).toEqual(mapSageStatus('08 OFICINA'))
  })

  it('treats A RECEBER as the entry state, never as ready', () => {
    const status = mapSageStatus('A RECEBER')
    expect(status).toEqual({ key: 'registered', label: 'Pedido registado', tone: 'neutral' })
    expect(status.label).not.toMatch(/pronto/i)
  })

  it('never returns the raw Sage code, also for unmapped or missing statuses', () => {
    const unknown = { key: 'unknown', label: 'Estado em atualização', tone: 'neutral' }
    expect(mapSageStatus('99 NOVO ESTADO')).toEqual(unknown)
    expect(mapSageStatus(null)).toEqual(unknown)
    expect(mapSageStatus(undefined)).toEqual(unknown)
    expect(JSON.stringify(mapSageStatus('99 NOVO ESTADO'))).not.toContain('NOVO ESTADO')
  })

  it('formats the repair document type', () => {
    expect(formatDocumentType('PAT')).toBe('Pedido de Assistência Técnica (PAT)')
  })
})
