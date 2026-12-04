// Country dialling codes offered on the activation form. Portugal first; the
// rest cover the countries Megactec customers are most likely to use.
export interface PhoneCountry {
  iso: string
  name: string
  dialCode: string
}

export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  { iso: 'PT', name: 'Portugal', dialCode: '+351' },
  { iso: 'ES', name: 'Espanha', dialCode: '+34' },
  { iso: 'FR', name: 'França', dialCode: '+33' },
  { iso: 'DE', name: 'Alemanha', dialCode: '+49' },
  { iso: 'GB', name: 'Reino Unido', dialCode: '+44' },
  { iso: 'CH', name: 'Suíça', dialCode: '+41' },
  { iso: 'LU', name: 'Luxemburgo', dialCode: '+352' },
  { iso: 'BE', name: 'Bélgica', dialCode: '+32' },
  { iso: 'NL', name: 'Países Baixos', dialCode: '+31' },
  { iso: 'IT', name: 'Itália', dialCode: '+39' },
  { iso: 'BR', name: 'Brasil', dialCode: '+55' },
  { iso: 'AO', name: 'Angola', dialCode: '+244' },
  { iso: 'MZ', name: 'Moçambique', dialCode: '+258' },
  { iso: 'CV', name: 'Cabo Verde', dialCode: '+238' },
  { iso: 'US', name: 'Estados Unidos', dialCode: '+1' },
]

export const DEFAULT_PHONE_COUNTRY = PHONE_COUNTRIES[0]!

// Regional-indicator emoji for an ISO 3166-1 alpha-2 code ('PT' → 🇵🇹).
export function flagEmoji(iso: string): string {
  return String.fromCodePoint(...[...iso.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)))
}

// The country picker is hidden by default and appears once the value starts
// with a digit.
export function shouldShowCountryPicker(value: string): boolean {
  return /^\d/.test(value.trimStart())
}

// Value sent to the backend, which normalises it to E.164. A value typed with
// its own '+' prefix is sent unchanged.
export function composePhone(value: string, dialCode: string): string {
  const trimmed = value.trim()
  return shouldShowCountryPicker(trimmed) ? `${dialCode} ${trimmed}` : trimmed
}
