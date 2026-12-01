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
}
