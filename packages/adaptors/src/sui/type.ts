/**
 * @file type.
 */
import { Combine } from '@mesonfi/base'
import { SuiClient, SuiTransactionBlockResponse } from '@mysten/sui/client'
import { BigNumber } from 'ethers'
import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export interface IMesonSuiNetworkClient extends Combine<IMesonNetworkClientCommon<'sui'>, SuiClient> {
  _detectNetwork(): Promise<string>

  _getTokenBalance (addr: string, coinType: string): Promise<BigNumber>

  _wrapSuiTx(txRes: SuiTransactionBlockResponse): {
    blockHash: string
    blockNumber: string
    hash: string
    from: string
    to?: string
    value: string
    input: string
    timestamp: string
    status: string
  }
}

export type IMesonSuiFailoverNetworkClient = Failover<'sui', IMesonSuiNetworkClient>

export interface IMesonSuiWallet extends IMesonWalletCommon<'sui'> {
  signMessage(message: string): MesonData
}

export interface IMesonSuiWalletWithExtension extends IMesonWalletCommon<'sui'> {
  readonly ext: MesonData
}

declare module '../types' {

  interface MesonNetworkClientMap {
    sui: IMesonSuiNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    sui: IMesonSuiFailoverNetworkClient
  }

  interface MesonWalletMap {
    sui: IMesonSuiWallet
  }

  interface MesonWalletMapWithExtension {
    sui: IMesonSuiWalletWithExtension
  }
}

export {}
