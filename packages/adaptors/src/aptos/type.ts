/**
 * @file type.
 */
import type { Aptos as AptosClient, LedgerInfo } from '@aptos-labs/ts-sdk'
import { Combine } from '@mesonfi/base'

import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export interface IMesonAptosNetworkClient extends Combine<IMesonNetworkClientCommon<'aptos'>, AptosClient> {
  _detectNetwork(): Promise<LedgerInfo>
}

export type IMesonAptosFailoverNetworkClient = Failover<'aptos', IMesonAptosNetworkClient>

export interface IMesonAptosWallet extends IMesonWalletCommon<'aptos'> {

  signMessage(message: string): MesonData

  deploy(module: string, metadata: string): Promise<MesonData>
}

export interface IMesonAptosWalletWithExtension extends IMesonWalletCommon<'aptos'> {
  readonly ext: MesonData
}

declare module '../types' {

  interface MesonNetworkClientMap {
    aptos: IMesonAptosNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    aptos: IMesonAptosFailoverNetworkClient
  }

  interface MesonWalletMap {
    aptos: IMesonAptosWallet
  }

  interface MesonWalletMapWithExtension {
    aptos: IMesonAptosWalletWithExtension
  }
}
