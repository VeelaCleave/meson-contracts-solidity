/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'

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

export function getMesonInstance (address: string, networkClient: IMesonBitcoinFailoverNetworkClient): MesonContract {
  return getContract(address, meson.ABI.Meson, networkClient)
}

export function getERC20Instance (address: string, networkClient: IMesonBitcoinFailoverNetworkClient): ERC20Contract {
  return getContract(address, meson.ABI.ERC20, networkClient)
}
