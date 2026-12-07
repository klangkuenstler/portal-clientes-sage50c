import type {
  ActivateAccountPayload,
  AuthUser,
  LoginPayload,
  RecoverAccessPayload,
  RequestPhoneCodePayload,
  RequestPhoneCodeResult,
} from '@/types/auth'

export type AuthErrorCode =
  | 'invalid-credentials'
  | 'invalid-code'
  | 'code-expired'
  | 'rate-limited'
  | 'validation'
  // Activation conflicts (HTTP 409); only reachable after a valid code (API_CONTRACT.md §1.2).
  | 'account-exists'
  | 'email-in-use'
  | 'unavailable'
  | 'error'

export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

export interface AuthService {
  getSession(): Promise<AuthUser | null>
  signIn(payload: LoginPayload): Promise<AuthUser>
  signInDemo(): Promise<AuthUser>
  requestActivationCode(payload: RequestPhoneCodePayload): Promise<RequestPhoneCodeResult>
  activateAccount(payload: ActivateAccountPayload): Promise<AuthUser>
  requestRecoveryCode(payload: RequestPhoneCodePayload): Promise<RequestPhoneCodeResult>
  confirmRecovery(payload: RecoverAccessPayload): Promise<void>
  signOut(): Promise<void>
  // POST /api/me/email/verification: asks the backend to send the confirmation link again to
  // the account's unverified email (API_CONTRACT.md §3). Takes no input.
  resendEmailVerification(): Promise<void>
}
