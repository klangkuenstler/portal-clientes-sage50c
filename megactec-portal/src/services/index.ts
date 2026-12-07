import { createMockAuthService } from './mock/auth'
import { createMockNotificationService } from './mock/notifications'
import { createMockRepairService, type DemoScenario } from './mock/repairs'
import type { AuthService } from './auth'
import type { NotificationService } from './notifications'
import type { RepairService } from './repairs'

const mockAuthService = createMockAuthService()

// Replace these factories with authenticated backend adapters once the Windows x86 .NET API is available.
// A production adapter must enforce customer isolation and OTP verification on the server.
export function getRepairService(scenario: DemoScenario): RepairService {
  return createMockRepairService(scenario)
}

// The demo keeps the read state in memory (mock/notifications.ts). The HTTP adapter must send
// nothing but notification IDs: the backend derives the customer from the session.
export function getNotificationService(scenario: DemoScenario): NotificationService {
  return createMockNotificationService(scenario)
}

export function getAuthService(): AuthService {
  return mockAuthService
}
