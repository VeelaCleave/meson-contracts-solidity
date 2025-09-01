/**
 * @file type.
 */

import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export type IMesonTronNetworkClient = {
  fullNode: {
    host: string
    isConnected(): Promise<boolean>
  }
  trx: MesonData
  contract(abi: MesonData, address: string): MesonData
} & IMesonNetworkClientCommon<'tron'>

export type IMesonTronFailoverNetworkClient = Failover<'tron', IMesonTronNetworkClient>

export interface IMesonTronWallet extends IMesonWalletCommon<'tron'> {
}

export interface IMesonTronWalletWithExtension extends IMesonWalletCommon<'tron'> {
}

declare module '../types' {

  interface MesonNetworkClientMap {
    tron: IMesonTronNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    tron: IMesonTronFailoverNetworkClient
  }

  interface MesonWalletMap {
    tron: IMesonTronWallet
  }

  interface MesonWalletMapWithExtension {
    tron: IMesonTronWalletWithExtension
  }
}
