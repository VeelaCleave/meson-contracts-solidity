/**
 * @file types
 */
import { MesonNetworkStatus } from '@mesonfi/base'

export interface IMesonRpcs {

  readonly isReady: boolean

  isUrlHealthy(networkId: string, url: string): boolean

  waitForReady(): Promise<void>

  hasHealthyRpc(networkId: string): boolean

  getHealthyRpcStatus(networkId: string): MesonNetworkStatus[]

  getAllHealthyRpcStatus(): Record<string, MesonNetworkStatus[]>

  refreshAllRpcStatus(): Promise<void>

  fetchRpcs(): Promise<Record<string, MesonNetworkStatus[]>>
}

export type {
  MesonNetworkStatus,
}
