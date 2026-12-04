import { describe, expect, it } from 'vitest'
import { formatDocumentType, mapSageStatus } from '@/utils/status'

describe('Sage status and document mapping', () => {
  it('maps verified Sage 50c PAT status codes with normalized casing and whitespace', () => {
    expect(mapSageStatus(' 04 aguarda material ')).toEqual({
      code: '04 AGUARDA MATERIAL',
      label: 'A aguardar material',
      tone: 'warning',
    })
    expect(mapSageStatus('22 CLIENTE INCONTAC')).toEqual({
      code: '22 CLIENTE INCONTAC',
      label: 'A aguardar contacto',
      tone: 'warning',
    })
    expect(mapSageStatus('19 PRONTO')).toEqual({ code: '19 PRONTO', label: 'Pronto', tone: 'success' })
    expect(mapSageStatus('20 ENTREGUE/CONCLUID')).toEqual({
      code: '20 ENTREGUE/CONCLUID',
      label: 'Concluído',
      tone: 'success',
    })
  })

  it('treats A RECEBER as the entry state, never as ready', () => {
    const status = mapSageStatus('A RECEBER')
    expect(status).toEqual({ code: 'A RECEBER', label: 'Pedido registado', tone: 'neutral' })
    expect(status.label).not.toMatch(/pronto/i)
  })

  it('never shows raw Sage codes for unmapped or missing statuses', () => {
    expect(mapSageStatus('99 NOVO ESTADO')).toEqual({
      code: '99 NOVO ESTADO',
      label: 'Estado em atualização',
      tone: 'neutral',
    })
    expect(mapSageStatus(null)).toEqual({ label: 'Estado em atualização', tone: 'neutral' })
    expect(mapSageStatus(undefined)).toEqual({ label: 'Estado em atualização', tone: 'neutral' })
  })

  it('formats known repair document types', () => {
    expect(formatDocumentType('PAT')).toBe('Pedido de Assistência Técnica (PAT)')
    expect(formatDocumentType('FOLHA_OBRA')).toBe('Folha de Obra')
    expect(formatDocumentType(undefined)).toBe('Processo de reparação')
  })
})
