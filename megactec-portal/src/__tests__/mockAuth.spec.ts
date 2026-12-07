import { beforeEach, describe, expect, it } from 'vitest'
import type { AuthErrorCode } from '@/services/auth'
import {
  createMockAuthService,
  DEMO_AUTH_EMAIL,
  DEMO_AUTH_PASSWORD,
  DEMO_AUTH_PHONE,
  DEMO_OTP_CODE,
} from '@/services/mock/auth'

const NEW_PHONE = '913000111'
const NEW_PASSWORD = 'outra-palavra-passe'

function activation(overrides: { phone?: string; notificationEmail?: string | null } = {}) {
  return {
    phone: NEW_PHONE,
    code: DEMO_OTP_CODE,
    password: NEW_PASSWORD,
    notificationEmail: null,
    ...overrides,
  }
}

async function expectAuthError(action: Promise<unknown>, code: AuthErrorCode) {
  await expect(action).rejects.toMatchObject({ name: 'AuthError', code })
}

beforeEach(() => {
  window.sessionStorage.clear()
})

describe('demo activation', () => {
  it('activates an account without email', async () => {
    const auth = createMockAuthService(0)
    const user = await auth.activateAccount(activation())

    expect(user).toMatchObject({ email: null, emailVerified: false, isDemo: true })
    expect(await auth.getSession()).toEqual(user)
    await expect(
      auth.signIn({ identifier: NEW_PHONE, password: NEW_PASSWORD }),
    ).resolves.toMatchObject({ id: user.id })
  })

  it('rejects an empty email instead of treating it as an opt-out', async () => {
    const auth = createMockAuthService(0)
    await expect(auth.activateAccount(activation({ notificationEmail: '' }))).rejects.toMatchObject(
      { name: 'AuthError', code: 'validation' },
    )
  })

  it('returns account-exists for a phone that already has an account, changing nothing', async () => {
    const auth = createMockAuthService(0)
    await expectAuthError(
      auth.activateAccount(
        activation({ phone: DEMO_AUTH_PHONE, notificationEmail: 'intruso@exemplo.pt' }),
      ),
      'account-exists',
    )

    expect(await auth.getSession()).toBeNull()
    await expectAuthError(
      auth.signIn({ identifier: DEMO_AUTH_PHONE, password: NEW_PASSWORD }),
      'invalid-credentials',
    )
    await expectAuthError(
      auth.signIn({ identifier: 'intruso@exemplo.pt', password: NEW_PASSWORD }),
      'invalid-credentials',
    )
    const owner = await auth.signIn({ identifier: DEMO_AUTH_PHONE, password: DEMO_AUTH_PASSWORD })
    expect(owner.email).toBe(DEMO_AUTH_EMAIL)
  })

  it('returns email-in-use for an email another account holds verified', async () => {
    const auth = createMockAuthService(0)
    await expectAuthError(
      auth.activateAccount(activation({ notificationEmail: ` ${DEMO_AUTH_EMAIL.toUpperCase()} ` })),
      'email-in-use',
    )
    expect(await auth.getSession()).toBeNull()
    // The phone was not bound by the failed attempt.
    await expect(auth.activateAccount(activation())).resolves.toMatchObject({ email: null })
  })

  it('does not let an unverified email block another account', async () => {
    const auth = createMockAuthService(0)
    const email = 'partilhado@exemplo.pt'
    const first = await auth.activateAccount(activation({ notificationEmail: email }))
    const second = await auth.activateAccount(
      activation({ phone: '914000222', notificationEmail: email }),
    )

    expect(first).toMatchObject({ email, emailVerified: false })
    expect(second).toMatchObject({ email, emailVerified: false })
    expect(second.id).not.toBe(first.id)
    // Neither can log in with it until one of them verifies it.
    await expectAuthError(
      auth.signIn({ identifier: email, password: NEW_PASSWORD }),
      'invalid-credentials',
    )
  })

  it('requires a valid code before reporting a conflict', async () => {
    const auth = createMockAuthService(0)
    await expect(
      auth.activateAccount({ ...activation({ phone: DEMO_AUTH_PHONE }), code: '000000' }),
    ).rejects.toMatchObject({ name: 'AuthError', code: 'invalid-code' })
  })
})

describe('demo login', () => {
  it('accepts a verified email and reports it on the user', async () => {
    const auth = createMockAuthService(0)
    const user = await auth.signIn({ identifier: DEMO_AUTH_EMAIL, password: DEMO_AUTH_PASSWORD })
    expect(user).toMatchObject({ email: DEMO_AUTH_EMAIL, emailVerified: true })
  })

  it('refuses email login while the email is unverified, but accepts the phone', async () => {
    const auth = createMockAuthService(0)
    const email = 'novo@exemplo.pt'
    const user = await auth.activateAccount(activation({ notificationEmail: email }))
    expect(user).toMatchObject({ email, emailVerified: false })

    await expectAuthError(
      auth.signIn({ identifier: email, password: NEW_PASSWORD }),
      'invalid-credentials',
    )
    await expect(
      auth.signIn({ identifier: NEW_PHONE, password: NEW_PASSWORD }),
    ).resolves.toMatchObject({ id: user.id })
  })

  it('treats an identifier with @ as an email only, and without @ as a phone only', async () => {
    const auth = createMockAuthService(0)
    // Contains the demo phone digits, but the '@' makes it an email that matches no account.
    await expectAuthError(
      auth.signIn({ identifier: `${DEMO_AUTH_PHONE}@exemplo.pt`, password: DEMO_AUTH_PASSWORD }),
      'invalid-credentials',
    )
    // The email without '@' is read as a phone, so it cannot match the email.
    await expectAuthError(
      auth.signIn({
        identifier: DEMO_AUTH_EMAIL.replace('@', ''),
        password: DEMO_AUTH_PASSWORD,
      }),
      'invalid-credentials',
    )
    await expect(
      auth.signIn({ identifier: `+351 ${DEMO_AUTH_PHONE}`, password: DEMO_AUTH_PASSWORD }),
    ).resolves.toMatchObject({ emailVerified: true })
  })
})
