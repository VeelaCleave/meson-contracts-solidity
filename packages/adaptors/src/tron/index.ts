/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'
import { MesonData, WithProvider } from '../types'

import { TronNetworkClient } from './client'
import { TronContract } from './contract'
import { IMesonTronFailoverNetworkClient } from './type'
import { TronWallet } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  TronNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: TronWallet,
  fromPrivateKey: TronWallet.fromPrivateKey,
  fromExtension: TronWallet.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonTronFailoverNetworkClient): WithProvider<MesonContract, 'tron'> {
  return new TronContract(address, meson.ABI.Meson, networkClient) as MesonData
}

export function getERC20Instance (address: string, networkClient: IMesonTronFailoverNetworkClient): WithProvider<ERC20Contract, 'tron'> {
  return new TronContract(address, meson.ABI.ERC20, networkClient) as MesonData
}
