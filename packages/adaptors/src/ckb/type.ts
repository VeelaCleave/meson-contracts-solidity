/**
 * @file type.
 */
import { config, Indexer, RPC as CkbRPC } from '@ckb-lumos/lumos'
import type { CKBComponents } from '@ckb-lumos/rpc/lib/types/api'
import { Combine, IMesonNetworkMetadata, IMesonToken } from '@mesonfi/base'

import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export interface IMesonCkbNetworkClient extends Combine<IMesonNetworkClientCommon<'ckb'>, CkbRPC> {

  readonly metadata: IMesonNetworkMetadata
  readonly tokens: IMesonToken[]
  readonly network: typeof config.TESTNET
  readonly joyidCodeHash: string
  readonly indexer: Indexer

  _detectNetwork(): Promise<CKBComponents.BlockchainInfo>

  _addressFromPkh(pkh?: string): string

  _prefixFromCodeHash(codeHash: string): string
}

export type IMesonCkbFailoverNetworkClient = Failover<'ckb', IMesonCkbNetworkClient>

export interface IMesonCkbWallet extends IMesonWalletCommon<'ckb'> {
}

export interface IMesonCkbWalletWithExtension extends IMesonWalletCommon<'ckb'> {
  readonly ext: MesonData
}

declare module '../types' {

  interface MesonNetworkClientMap {
    ckb: IMesonCkbNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    ckb: IMesonCkbFailoverNetworkClient
  }

  interface MesonWalletMap {
    ckb: IMesonCkbWallet
  }

  interface MesonWalletMapWithExtension {
    ckb: IMesonCkbWalletWithExtension
  }
}
