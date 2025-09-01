/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'
import { WithProvider } from '../types'

import { BitcoinNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonBitcoinFailoverNetworkClient } from './type'
import { BtcWalletFromExtension, BtcWallet } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  BitcoinNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: BtcWallet,
  fromPrivateKey: BtcWallet.fromPrivateKey,
  fromExtension: BtcWalletFromExtension.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonBitcoinFailoverNetworkClient): WithProvider<MesonContract, 'bitcoin'> {
  return getContract(address, meson.ABI.Meson, networkClient)
}

export function getERC20Instance (address: string, networkClient: IMesonBitcoinFailoverNetworkClient): WithProvider<ERC20Contract, 'bitcoin'> {
  return getContract(address, meson.ABI.ERC20, networkClient)
}
