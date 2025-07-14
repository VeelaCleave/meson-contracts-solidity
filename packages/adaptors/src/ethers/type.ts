/**
 * @file type.
 */
import { ethers, providers } from 'ethers'
import { Failover, IMesonNetworkClientCommon, IMesonWalletCommon } from '../types'

export type IMesonEthersNetworkClient = providers.StaticJsonRpcProvider & IMesonNetworkClientCommon<'ethers'>

export type IMesonEthersFailoverNetworkClient = Failover<'ethers', IMesonEthersNetworkClient>

export type IMesonEthersWallet = ethers.Wallet & IMesonWalletCommon<'ethers'>

export type IMesonEthersWalletWithExtension = ethers.VoidSigner & IMesonWalletCommon<'ethers'>

declare module '../types' {

  interface MesonNetworkClientMap {
    ethers: IMesonEthersNetworkClient
  }

  interface MesonFailoverNetworkClientMap {
    ethers: IMesonEthersFailoverNetworkClient
  }

  interface MesonWalletMap {
    ethers: IMesonEthersWallet
  }

  interface MesonWalletMapWithExtension {
    ethers: IMesonEthersWalletWithExtension
  }
}
