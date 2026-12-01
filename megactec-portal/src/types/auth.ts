// Portal-facing authentication contract.
// Customer-to-Sage binding and 6-digit phone OTP verification are enforced by the backend.
export interface AuthUser {
  id: string
  displayName: string
  maskedPhone: string
  email: string | null
  isDemo: boolean
}

export interface LoginPayload {
  identifier: string
  password: string
}

export interface RequestPhoneCodePayload {
  phone: string
}

export interface RequestPhoneCodeResult {
  message: string
  maskedPhone: string
  resendAfterSeconds: number
  demoCodeHint?: string
}

export interface ActivateAccountPayload {
  phone: string
  code: string
  email: string
  password: string
}

export interface RecoverAccessPayload {
  phone: string
  code: string
  newPassword: string
}
