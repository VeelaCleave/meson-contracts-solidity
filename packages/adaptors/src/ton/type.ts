/**
 * @file type.
 */
import { Combine, IMesonToken } from '@mesonfi/base'
import { TonClient } from '@ton/ton'

import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export interface IMesonTonNetworkClient extends Combine<IMesonNetworkClientCommon<'ton'>, TonClient> {

  readonly tokens: IMesonToken[]

  _detectNetwork(): Promise<boolean>
}

export type IMesonTonFailoverNetworkClient = Failover<'ton', IMesonTonNetworkClient>

export interface IMesonTonWallet extends IMesonWalletCommon<'ton'> {
}

export interface IMesonTonWalletWithExtension extends IMesonWalletCommon {
  readonly ext: MesonData
}

declare module '../types' {

  interface MesonNetworkClientMap {
    ton: IMesonTonNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    ton: IMesonTonFailoverNetworkClient
  }

  interface MesonWalletMap {
    ton: IMesonTonWallet
  }

  interface MesonWalletMapWithExtension {
    ton: IMesonTonWalletWithExtension
  }
}

export {}
