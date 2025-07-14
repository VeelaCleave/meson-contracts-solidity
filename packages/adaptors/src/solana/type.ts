/**
 * @file type.
 */
import { Combine } from '@mesonfi/base'
import { Connection as SolConnection } from '@solana/web3.js'
import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export interface IMesonSolanaNetworkClient extends Combine<IMesonNetworkClientCommon<'solana'>, SolConnection> {
  _detectNetwork(): Promise<string>
  _getTransactionCount (addr: string): Promise<number>
}

export type IMesonSolanaFailoverNetworkClient = Failover<'solana', IMesonSolanaNetworkClient>

export interface IMesonSolanaWallet extends IMesonWalletCommon<'solana'> {
  signMessage(message: string): MesonData
}

export interface IMesonSolanaWalletWithExtension extends IMesonWalletCommon<'solana'> {
  readonly ext: MesonData
}

declare module '../types' {

  interface MesonNetworkClientMap {
    solana: IMesonSolanaNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    solana: IMesonSolanaFailoverNetworkClient
  }

  interface MesonWalletMap {
    solana: IMesonSolanaWallet
  }

  interface MesonWalletMapWithExtension {
    solana: IMesonSolanaWalletWithExtension
  }
}
