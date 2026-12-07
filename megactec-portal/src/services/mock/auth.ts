import { AuthError, type AuthService } from '@/services/auth'
import type {
  ActivateAccountPayload,
  AuthUser,
  LoginPayload,
  RecoverAccessPayload,
  RequestPhoneCodePayload,
} from '@/types/auth'

export const DEMO_AUTH_PHONE = '912345678'
export const DEMO_AUTH_EMAIL = 'demo@exemplo.pt'
export const DEMO_AUTH_PASSWORD = 'megactec-demo'
export const DEMO_OTP_CODE = '123456'

const SESSION_STORAGE_KEY = 'megactec.demo.session'

interface StoredDemoAccount {
  id: string
  displayName: string
  phone: string
  email: string | null
  // The demo has no verification flow: only the seeded account has a verified email.
  emailVerified: boolean
  password: string
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '')
  if (digits.startsWith('00351') && digits.length === 14) {
    return digits.slice(5)
  }
  if (digits.startsWith('351') && digits.length === 12) {
    return digits.slice(3)
  }
  return digits
}

export function isValidPhone(raw: string): boolean {
  const normalized = normalizePhone(raw)
  return /^\d{9,15}$/.test(normalized)
}

export function isValidSixDigitCode(raw: string): boolean {
  return /^\d{6}$/.test(raw.trim())
}

export function maskPhone(normalized: string): string {
  if (normalized.length < 6) return normalized
  const head = normalized.slice(0, 2)
  const tail = normalized.slice(-3)
  return `+351 ${head}• ••• ${tail}`
}

function toAuthUser(account: StoredDemoAccount): AuthUser {
  return {
    id: account.id,
    displayName: account.displayName,
    maskedPhone: maskPhone(account.phone),
    email: account.email,
    emailVerified: account.email !== null && account.emailVerified,
    isDemo: true,
  }
}

function readPersistedSession(): AuthUser | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as AuthUser
    // Sessions saved before `emailVerified` existed are read as unverified.
    return { ...stored, emailVerified: stored.emailVerified === true }
  } catch {
    return null
  }
}

function writePersistedSession(user: AuthUser | null): void {
  try {
    if (user) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
    }
  } catch {
    // Ignore storage failures in restricted environments.
  }
}

function validatePasswordStrength(password: string): void {
  if (password.length < 8) {
    throw new AuthError('validation', 'A palavra-passe deve ter pelo menos 8 caracteres.')
  }
}

function validateEmail(email: string): string {
  const cleaned = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    throw new AuthError('validation', 'Indique um endereço de email válido.')
  }
  return cleaned
}

export function createMockAuthService(delayMs = 200): AuthService {
  // In-memory synthetic demo registry; never represents real Sage customer credentials.
  const accounts: StoredDemoAccount[] = [
    {
      id: 'demo-user-1',
      displayName: 'Cliente Demonstração',
      phone: DEMO_AUTH_PHONE,
      email: DEMO_AUTH_EMAIL,
      emailVerified: true,
      password: DEMO_AUTH_PASSWORD,
    },
  ]
  const pendingCodes = new Map<string, string>()

  async function wait() {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }

  function requireValidPhone(rawPhone: string): string {
    const normalized = normalizePhone(rawPhone)
    if (!isValidPhone(normalized)) {
      throw new AuthError('validation', 'Indique um número de telemóvel válido (ex.: 912 345 678).')
    }
    return normalized
  }

  function verifyCode(phone: string, rawCode: string): void {
    const code = rawCode.trim()
    if (!isValidSixDigitCode(code)) {
      throw new AuthError('invalid-code', 'Introduza o código de 6 dígitos recebido.')
    }
    const expected = pendingCodes.get(phone) ?? DEMO_OTP_CODE
    if (code !== expected) {
      throw new AuthError('invalid-code', 'O código de ativação indicado é inválido.')
    }
    pendingCodes.delete(phone)
  }

  // An identifier containing '@' is an email, anything else is a phone; never both
  // (API_CONTRACT.md §3). Email login only matches a verified email.
  function findByIdentifier(identifier: string): StoredDemoAccount | undefined {
    const trimmed = identifier.trim()
    if (trimmed.includes('@')) {
      const email = trimmed.toLowerCase()
      return accounts.find((account) => account.emailVerified && account.email === email)
    }
    const phone = normalizePhone(trimmed)
    return phone.length >= 9 ? accounts.find((account) => account.phone === phone) : undefined
  }

  async function issueDemoCode(payload: RequestPhoneCodePayload) {
    await wait()
    const phone = requireValidPhone(payload.phone)
    pendingCodes.set(phone, DEMO_OTP_CODE)
    return {
      message:
        'Se o número estiver associado a uma ficha de cliente Megactec, foi enviado um código de 6 dígitos.',
      maskedPhone: maskPhone(phone),
      resendAfterSeconds: 60,
      demoCodeHint: DEMO_OTP_CODE,
    }
  }

  return {
    async getSession() {
      return readPersistedSession()
    },

    async signIn(payload: LoginPayload) {
      await wait()
      const identifier = payload.identifier.trim()
      if (!identifier || !payload.password) {
        throw new AuthError('validation', 'Preencha o email ou telemóvel e a palavra-passe.')
      }
      const account = findByIdentifier(identifier)
      if (!account || account.password !== payload.password) {
        throw new AuthError('invalid-credentials', 'Credenciais de demonstração inválidas.')
      }
      const user = toAuthUser(account)
      writePersistedSession(user)
      return user
    },

    async signInDemo() {
      await wait()
      const user = toAuthUser(accounts[0]!)
      writePersistedSession(user)
      return user
    },

    requestActivationCode: issueDemoCode,

    async activateAccount(payload: ActivateAccountPayload) {
      await wait()
      const phone = requireValidPhone(payload.phone)
      const email =
        payload.notificationEmail === null ? null : validateEmail(payload.notificationEmail)
      validatePasswordStrength(payload.password)
      verifyCode(phone, payload.code)

      // Conflicts come after a valid code, and never change the existing account.
      if (accounts.some((account) => account.phone === phone)) {
        throw new AuthError(
          'account-exists',
          'Já existe uma conta ativa para este número. Inicie sessão ou recupere o acesso.',
        )
      }
      // Only a verified email blocks: an unverified claim must not let one account occupy
      // another person's address (API_CONTRACT.md §3).
      if (
        email !== null &&
        accounts.some((account) => account.emailVerified && account.email === email)
      ) {
        throw new AuthError(
          'email-in-use',
          'Este email já está associado a outra conta. Indique outro email ou continue sem notificações por email.',
        )
      }

      const account: StoredDemoAccount = {
        id: `demo-user-${accounts.length + 1}`,
        displayName: 'Cliente Demonstração',
        phone,
        email,
        emailVerified: false,
        password: payload.password,
      }
      accounts.push(account)

      const user = toAuthUser(account)
      writePersistedSession(user)
      return user
    },

    requestRecoveryCode: issueDemoCode,

    async confirmRecovery(payload: RecoverAccessPayload) {
      await wait()
      const phone = requireValidPhone(payload.phone)
      verifyCode(phone, payload.code)
      validatePasswordStrength(payload.newPassword)

      const existing = accounts.find((account) => account.phone === phone)
      if (existing) {
        existing.password = payload.newPassword
      }
    },

    async signOut() {
      await wait()
      writePersistedSession(null)
    },

    // Sends nothing: the demo has no mail server and no verification flow. The contract only
    // defines the `202` answer; refusing an account with nothing to confirm is the demo's choice.
    async resendEmailVerification() {
      await wait()
      const session = readPersistedSession()
      if (!session?.email || session.emailVerified) {
        throw new AuthError('validation', 'Não existe um email por confirmar nesta conta.')
      }
    },
  }
}
