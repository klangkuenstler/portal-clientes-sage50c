import { describe, expect, it } from 'vitest'
import { formatDocumentType, mapSageStatus } from '@/utils/status'

describe('Sage status and document mapping', () => {
  it('maps observed Sage 50c PAT status codes with normalized casing and whitespace', () => {
    expect(mapSageStatus(' 04 aguarda material ')).toEqual({
      code: '04 AGUARDA MATERIAL',
      label: 'A aguardar material',
      tone: 'warning',
    })
    expect(mapSageStatus('A RECEBER')).toEqual({
      code: 'A RECEBER',
      label: 'Pronto / A receber',
      tone: 'success',
    })
    expect(mapSageStatus('22 CLIENTE INCONTAC')).toEqual({
      code: '22 CLIENTE INCONTAC',
      label: 'Cliente incontactável',
      tone: 'warning',
    })
  })

  it('falls back safely for unmapped or missing status codes without inventing labels', () => {
    expect(mapSageStatus('99 NOVO ESTADO')).toEqual({
      code: '99 NOVO ESTADO',
      label: '99 NOVO ESTADO',
      tone: 'neutral',
    })
    expect(mapSageStatus(null, 'Concluída')).toEqual({
      label: 'Concluída',
      tone: 'neutral',
    })
    expect(mapSageStatus(undefined)).toEqual({
      label: 'Estado desconhecido',
      tone: 'neutral',
    })
  })

  it('formats known repair document types', () => {
    expect(formatDocumentType('PAT')).toBe('Pedido de Assistência Técnica (PAT)')
    expect(formatDocumentType('FOLHA_OBRA')).toBe('Folha de Obra')
    expect(formatDocumentType(undefined)).toBe('Processo de reparação')
  })
})
