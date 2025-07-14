/**
 * @file type.
 */
import { Combine } from '@mesonfi/base'
import { Contract as StarkContract, RpcProvider as StarkProvider } from 'starknet'
import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon, MesonData } from '../types'

export interface IMesonStarknetNetworkClient extends Combine<IMesonNetworkClientCommon<'starknet'>, StarkProvider> {
  readonly _coreToken: StarkContract
}

export type IMesonStarknetFailoverNetworkClient = Failover<'starknet', IMesonStarknetNetworkClient>

export interface IMesonStarknetWallet extends IMesonWalletCommon<'starknet'> {
  signMessage(message: string): MesonData
}

export interface IMesonStarknetWalletWithExtension extends IMesonWalletCommon<'starknet'> {
  readonly ext: MesonData
}

declare module '../types' {

  interface MesonNetworkClientMap {
    starknet: IMesonStarknetNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    starknet: IMesonStarknetFailoverNetworkClient
  }

  interface MesonWalletMap {
    starknet: IMesonStarknetWallet
  }

  interface MesonWalletMapWithExtension {
    starknet: IMesonStarknetWalletWithExtension
  }
}

export {}
