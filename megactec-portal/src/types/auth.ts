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
  password: string
  // Opt-in for repair-stage email notifications; null when the customer declined.
  // Phone + password is the login for every account; the email is optional.
  notificationEmail: string | null
}

export interface RecoverAccessPayload {
  phone: string
  code: string
  newPassword: string
}
