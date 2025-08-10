/**
 * @file MesonNetwork
 */

import { IMesonToken, IMesonTokenData, IMesonTokenDataWithPartner, MesonAddressFormat } from './MesonToken'

export interface IMesonNetworkNativeCurrency {

  symbol: string

  decimals: number

  name?: string

  icon?: string
}

export interface IMesonNetworkMetadata {
  tx_hash_siglock?: string
  tx_hash_refcell?: string
  tx_hash_joyid?: string
  tx_hash_xudt?: string
  code_hash_refcell?: string
  code_hash_xudt?: string
  url_tonconsole?: string
  pools?: (number | string)[][]
}

export interface IMesonNetworkData {

  id: string

  name: string

  alias: string

  chainId: string

  explorer?: string

  slip44: string

  shortSlip44: string

  addressFormat: MesonAddressFormat

  url: string

  mesonAddress: string

  nativeCurrency?: IMesonNetworkNativeCurrency

  extensions: string[]

  metadata?: IMesonNetworkMetadata

  tokens: IMesonTokenData[]

  disabled: boolean
}

export interface IMesonNetwork<T extends IMesonToken = IMesonToken> extends Omit<IMesonNetworkData, 'tokens'> {

  readonly networkId: string

  readonly coreDecimals: number

  readonly tokens: T[]

  getData(): IMesonNetworkData

  supportExtension(extensionType: string): boolean

  getMesonAddressLink(): string

  hasToken(tokenIndex: number): boolean

  getTokenByTokenIndex(tokenIndex: number): T

  getTokensByCategory(category: string): T[]

  getTokenByCategory(category: string): T | undefined

  getCoreToken(): T | undefined

  getCoreSymbol(): string | undefined
}

export interface IMesonNetworkDataWithPartner extends Omit<IMesonNetworkData, 'tokens' | 'addressFormat' | 'disabled'> {

  disabled?: boolean

  addressFormat: string

  uctAddress?: string

  tokens: IMesonTokenDataWithPartner[]
}

export interface MesonNetworkStatusCommon {
  networkId: string
  addressFormat: MesonAddressFormat
  url: string
}

export interface MesonNetworkStatusHealthy extends MesonNetworkStatusCommon {
  latency: number
  lastBlockNumber: string
  lastBlockTimestamp: string
  gasPrice?: string
  healthy: true
}

export interface MesonNetworkStatusError extends MesonNetworkStatusCommon {
  error: string
  healthy: false
}

export type MesonNetworkStatus = MesonNetworkStatusHealthy | MesonNetworkStatusError
