import { createMockAuthService } from './mock/auth'
import { createMockRepairService, type DemoScenario } from './mock/repairs'
import type { AuthService } from './auth'
import type { RepairService } from './repairs'

const mockAuthService = createMockAuthService()

// Replace these factories with authenticated backend adapters once the Windows x86 .NET API is available.
// A production adapter must enforce customer isolation and OTP verification on the server.
export function getRepairService(scenario: DemoScenario): RepairService {
  return createMockRepairService(scenario)
}

export function getAuthService(): AuthService {
  return mockAuthService
}
