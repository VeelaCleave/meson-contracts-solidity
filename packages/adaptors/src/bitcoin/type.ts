/**
 * @file type.
 */
import type { Network } from 'bitcoinjs-lib'
import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export interface IMesonBitcoinNetworkClient extends IMesonNetworkClientCommon<'bitcoin'> {
  readonly isTestnet: boolean
  readonly mesonAddress: string
  readonly network: Network

  _detectNetwork(): Promise<boolean>

  _fetch(path: string): Promise<Response>

  _tx(data: string): Promise<string>

  _getFeeRate(): Promise<MesonData>
}

export type IMesonBitcoinFailoverNetworkClient = Failover<'bitcoin', IMesonBitcoinNetworkClient>;

export interface IMesonBitcoinWallet extends IMesonWalletCommon<'bitcoin'> {
}

export interface IMesonBitcoinWalletWithExtension extends IMesonWalletCommon<'bitcoin'> {
  readonly ext: MesonData

  deploy(): Promise<MesonData>
}

declare module '../types' {

  interface MesonNetworkClientMap {
    bitcoin: IMesonBitcoinNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    bitcoin: IMesonBitcoinFailoverNetworkClient
  }

  interface MesonWalletMap {
    bitcoin: IMesonBitcoinWallet
  }

  interface MesonWalletMapWithExtension {
    bitcoin: IMesonBitcoinWalletWithExtension
  }
}
