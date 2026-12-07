import { describe, expect, it } from 'vitest'
import { formatDate, formatDocumentType, formatQuantity } from '@/utils/format'

describe('Portuguese date presentation', () => {
  it('handles missing and invalid dates without misleading fallback dates', () => {
    expect(formatDate(null)).toBe('Não disponível')
    expect(formatDate('invalid')).toBe('Não disponível')
  })

  it('uses the Lisbon date at a summer UTC day boundary', () => {
    expect(formatDate('2026-07-01T23:30:00Z')).toBe(formatDate('2026-07-02T01:00:00Z'))
    expect(formatDate('2026-07-01T23:30:00Z', true)).toContain('00:30')
  })
})

describe('Document type presentation', () => {
  it('formats the repair document type', () => {
    expect(formatDocumentType('PAT')).toBe('Pedido de Assistência Técnica (PAT)')
  })
})

describe('Quantity presentation', () => {
  it('writes a quantity as a plain Portuguese number', () => {
    expect(formatQuantity(1)).toBe('1')
    expect(formatQuantity(2.5)).toBe('2,5')
    expect(formatQuantity(Number.NaN)).toBe('Não disponível')
  })
})
