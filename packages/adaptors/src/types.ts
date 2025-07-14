/**
 * @file index
 */
import type { BigNumber } from '@ethersproject/bignumber'
import {
  ERC20Contract,
  IMesonNetwork,
  IMesonPresets,
  IMesonRpcs,
  MesonAddressFormat,
  MesonContract,
} from '@mesonfi/base'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type MesonData = any

export interface WrappedTransaction {
  blockHash: string
  status?: number | string
}

export interface IMesonAdaptorBlockInfo {
  lastBlockNumber: string
  lastBlockTimestamp: string
}

export interface IMesonNetworkClientCommon<K extends MesonAddressFormat = MesonAddressFormat> {

  readonly addressFormat: K
  readonly configUrl: string
  readonly networkId: string
  readonly nodeUrl: string

  getBlockInfo(): Promise<IMesonAdaptorBlockInfo>

  getBlockNumber(): Promise<number>

  getGasPrice(): Promise<BigNumber>

  getBalance(addr: string): Promise<BigNumber>

  getCode(addr: string): Promise<string>

  getLogs(filter: MesonData): Promise<MesonData>

  send(method: string, params: MesonData[]): Promise<MesonData>

  waitForTransaction(hash: string, confirmations?: number, timeout?: number): Promise<WrappedTransaction>
}

export type IMesonNetworkClient<T extends MesonAddressFormat = MesonAddressFormat> = MesonNetworkClientMap[T]

export type Failover<T extends MesonAddressFormat, K extends IMesonNetworkClientCommon<T>, S extends keyof K = never> = Omit<K, S>

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface MesonNetworkClientMap {
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface MesonFailoverNetworkClientMap {
}

export type IMesonFailoverNetworkClient<T extends MesonAddressFormat = MesonAddressFormat> = MesonFailoverNetworkClientMap[T]

export type MesonNetworkClientConstructor<T extends MesonAddressFormat = MesonAddressFormat> = new(url: string, network: IMesonNetwork, WebSocketConstructor: WebSocketConstructor | null) => IMesonNetworkClient<T>

export interface IMesonWalletCommon<T extends MesonAddressFormat = MesonAddressFormat> {

  readonly networkClient: IMesonFailoverNetworkClient<T>

  readonly addressFormat: T

  readonly address: string

  sendTransaction(payload: MesonData, options: MesonData): Promise<MesonData>
}

export type IMesonWallet<T extends MesonAddressFormat = MesonAddressFormat> = MesonWalletMap[T]

export type MesonWalletConstructor<T extends MesonAddressFormat = MesonAddressFormat> = new(privateKey: string, provider: IMesonNetworkClient<T>) => IMesonWallet<T>

export type IMesonWalletWithExtension<T extends MesonAddressFormat = MesonAddressFormat> = MesonWalletMapWithExtension[T]

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface MesonWalletMap {

}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface MesonWalletMapWithExtension {

}

export type WebSocketConstructor = new (url: string) => WebSocket;

export interface IMesonAdaptorConfig<T extends MesonAddressFormat = MesonAddressFormat> {

  formatAddress: (address: string) => string

  isAddress: (address: string) => boolean

  clipRecipient: (recipient: string) => string

  NetworkClient: MesonNetworkClientConstructor<T>

  Wallet: {
    fromPrivateKey: (privateKey: string, provider: IMesonFailoverNetworkClient<T>) => IMesonWallet<T>
    fromExtension: (ext: MesonData, provider: IMesonFailoverNetworkClient<T>) => IMesonWalletWithExtension<T>
  }

  getMesonInstance(address: string, networkClient: IMesonFailoverNetworkClient<T>): MesonContract

  getERC20Instance(address: string, networkClient: IMesonFailoverNetworkClient<T>): ERC20Contract

}

export interface IMesonAdaptorManager {

  readonly rpcs: IMesonRpcs
  readonly presets: IMesonPresets

  isRpcStatusReady(): boolean

  refreshAllRpcStatus(): Promise<void>

  waitForRpcStatusReady(): Promise<void>

  getNetworkClient<T extends MesonAddressFormat = MesonAddressFormat>(networkId: string, url?: string): IMesonNetworkClient<T>

  getWalletByPrivateKey<T extends MesonAddressFormat = MesonAddressFormat>(privateKey: string, networkId: string): IMesonWallet<T>

  getWalletFromExtension<T extends MesonAddressFormat = MesonAddressFormat>(ext: MesonData, networkId: string): IMesonWalletWithExtension<T>

  getMesonInstance(address: string, networkId: string): MesonContract

  getERC20Instance(address: string, networkId: string): ERC20Contract

}
